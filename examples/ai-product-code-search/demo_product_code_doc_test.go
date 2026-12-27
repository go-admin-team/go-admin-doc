package dto_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/glebarez/sqlite"
	"github.com/go-admin-team/go-admin-core/v2/jwtauth"
	"gorm.io/gorm"

	"go-admin/app/demo/models"
	"go-admin/app/demo/service/dto"
	"go-admin/common/actions"
)

func TestDemoProductExactCode(t *testing.T) {
	db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{})
	if err != nil {
		t.Fatal(err)
	}
	sqlDB, err := db.DB()
	if err != nil {
		t.Fatal(err)
	}
	sqlDB.SetMaxOpenConns(1)
	defer sqlDB.Close()
	if err := db.AutoMigrate(&models.DemoProduct{}); err != nil {
		t.Fatal(err)
	}
	rows := []models.DemoProduct{{Name: "Alpha", Code: "A-001"}, {Name: "Prefix", Code: "A-001X"}, {Name: "Beta", Code: "B-002"}}
	if err := db.Create(&rows).Error; err != nil {
		t.Fatal(err)
	}
	gin.SetMode(gin.TestMode)
	r := gin.New()
	// Isolated test fixture only. The production router keeps JWT/Casbin/DataScope middleware.
	r.Use(func(c *gin.Context) {
		c.Set("db", db)
		c.Set(jwtauth.JwtPayloadKey, jwtauth.MapClaims{"identity": float64(7)})
		c.Next()
	})
	r.GET("/api/v1/demo-product", actions.Index[models.DemoProduct, dto.DemoProductSearch]())
	for _, check := range []struct {
		query string
		want  int
	}{{"&code=A-001", 1}, {"&code=A-00", 0}, {"", 3}} {
		w := httptest.NewRecorder()
		req := httptest.NewRequest(http.MethodGet, "/api/v1/demo-product?pageIndex=1&pageSize=10"+check.query, nil)
		r.ServeHTTP(w, req)
		var got struct {
			Code int
			Data struct {
				List  []models.DemoProduct
				Count int
			}
		}
		if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil {
			t.Fatal(err)
		}
		if w.Code != 200 || got.Code != 200 || len(got.Data.List) != check.want || got.Data.Count != check.want {
			t.Fatalf("%s: %d %s", check.query, w.Code, w.Body.String())
		}
		if check.want == 1 && got.Data.List[0].Code != "A-001" {
			t.Fatalf("wrong exact result: %+v", got)
		}
	}
}

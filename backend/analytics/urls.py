from django.urls import path
from .views import DealerPerformanceView, RegisterView

urlpatterns = [
    path('dealer-performance/', DealerPerformanceView.as_view()),
    path('register/', RegisterView.as_view(), name='register'),
]
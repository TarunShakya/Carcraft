from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny
from django.contrib.auth.models import User
from django.db.models import Count, Sum
from quotations.models import Sale

class DealerPerformanceView(APIView):
    def get(self, request):
        # 1. Total Sales + Total Revenue
        total_sales = Sale.objects.filter(status='Completed').count()
        total_revenue = Sale.objects.filter(status='Completed').aggregate(
            total=Sum('sale_price')
        )['total'] or 0

        # 2. Har Salesperson ka performance
        by_salesperson = list(
            Sale.objects.filter(status='Completed')
            .values('salesperson_name')
            .annotate(
                total_sales=Count('id'),
                total_revenue=Sum('sale_price')
            )
            .order_by('-total_revenue')
        )

        # 3. Payment Method ke hisaab se
        by_payment = list(
            Sale.objects.filter(status='Completed')
            .values('payment_method')
            .annotate(total_sales=Count('id'))
        )

        return Response({
            'total_sales': total_sales,
            'total_revenue': float(total_revenue),
            'by_salesperson': by_salesperson,
            'by_payment_method': by_payment,
        })

class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        full_name = request.data.get("full_name", "").strip()
        username = request.data.get("username", "").strip()
        email = request.data.get("email", "").strip()
        password = request.data.get("password", "")

        if not username or not email or not password:
            return Response(
                {"detail": "Username, email and password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(password) < 6:
            return Response(
                {"detail": "Password must be at least 6 characters."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if User.objects.filter(username=username).exists():
            return Response(
                {"detail": "This username is already taken."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if User.objects.filter(email=email).exists():
            return Response(
                {"detail": "This email is already registered."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        first_name = full_name.split(" ")[0] if full_name else ""
        last_name = " ".join(full_name.split(" ")[1:]) if full_name else ""

        user = User.objects.create_user(
            username=username,
            email=email,
            password=password,
            first_name=first_name,
            last_name=last_name,
        )

        return Response(
            {
                "detail": "Registration successful. Please login.",
                "username": user.username,
                "email": user.email,
            },
            status=status.HTTP_201_CREATED,
        )
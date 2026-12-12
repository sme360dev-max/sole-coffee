from django.contrib import admin
from django.urls import path
from django.views.generic import RedirectView

from accounts import views as accounts
from bookings import views as bookings
from config.api import health
from content.views import content as website_content
from content.views import photo as website_photo
from menu.views import menu_list
from orders.views import order_create
from society import views as society

admin.site.site_header = "ŚOLE"
admin.site.site_title = "ŚOLE admin"
admin.site.index_title = "Bookings, orders and members"

handler400 = "config.errors.bad_request"
handler403 = "config.errors.permission_denied"
handler404 = "config.errors.page_not_found"
handler500 = "config.errors.server_error"

urlpatterns = [
    path("", RedirectView.as_view(url="/admin/", permanent=False)),
    path("admin/", admin.site.urls),
    path("health/", health, name="health"),
    path("api/menu/", menu_list, name="menu"),
    path("api/content/", website_content, name="content"),
    path("api/content/photos/<slug:digest>/", website_photo, name="content-photo"),
    path("api/bookings/", bookings.booking_create, name="booking-create"),
    path("api/enquiries/", bookings.enquiry_create, name="enquiry-create"),
    path("api/orders/", order_create, name="order-create"),
    path("api/opening-list/", bookings.opening_list_join, name="opening-list"),
    path("api/society/", society.card_detail, name="society"),
    path("api/society/redeem/", society.card_redeem, name="society-redeem"),
    path("api/account/register/", accounts.register, name="account-register"),
    path("api/account/login/", accounts.login, name="account-login"),
    path("api/account/logout/", accounts.logout, name="account-logout"),
    path("api/account/me/", accounts.me, name="account-me"),
    path("api/account/dashboard/", accounts.dashboard, name="account-dashboard"),
]

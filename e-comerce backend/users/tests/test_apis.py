from django.urls import reverse
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase, APIClient

User = get_user_model()


class UserAPITestCase(APITestCase):
    """Base test case for user API testing"""

    def setUp(self):
        # Create test users
        self.admin_user = User.objects.create_user(
            email="admin@example.com",
            password="password123",
            first_name="Admin",
            last_name="User",
            is_staff=True,
        )

        self.regular_user = User.objects.create_user(
            email="user@example.com",
            password="password123",
            first_name="Regular",
            last_name="User",
            mobile_no="1234567890",
        )

        self.another_user = User.objects.create_user(
            email="another@example.com",
            password="password123",
            first_name="Another",
            last_name="User",
            mobile_no="9876543210",
        )

        self.client = APIClient()
        self.users_list_url = reverse("user-list")

    def get_user_detail_url(self, user_id):
        return reverse("user-detail", args=[user_id])

    def get_me_url(self):
        return reverse("user-me")


class UserListCreateTests(UserAPITestCase):
    """Tests for listing and creating users"""

    def test_list_users_authenticated(self):
        """Authenticated user should be able to list users"""
        self.client.force_authenticate(user=self.admin_user)
        response = self.client.get(self.users_list_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["results"]), 3)  # All 3 users

    def test_list_users_unauthenticated(self):
        """Unauthenticated user should not be able to list users"""
        self.client.logout()
        response = self.client.get(self.users_list_url)

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_create_user_valid_data(self):
        """Should create user with valid data"""
        self.client.force_authenticate(user=self.admin_user)

        user_data = {
            "email": "newuser@example.com",
            "first_name": "New",
            "last_name": "User",
            "mobile_no": "5555555555",
            "password": "securepassword123",
        }

        response = self.client.post(self.users_list_url, data=user_data, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(User.objects.count(), 4)
        self.assertEqual(response.data["email"], "newuser@example.com")
        self.assertEqual(response.data["first_name"], "New")
        self.assertEqual(response.data["last_name"], "User")

    def test_create_user_invalid_data(self):
        """Should not create user with invalid data"""
        self.client.force_authenticate(user=self.admin_user)

        # Missing required fields
        user_data = {"first_name": "Invalid User"}

        response = self.client.post(
            self.users_list_url,
            data=user_data,
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(User.objects.count(), 3)  # No new user created


class UserDetailUpdateDeleteTests(UserAPITestCase):
    """Tests for retrieving, updating and deleting users"""

    def test_get_user_detail(self):
        """Should retrieve user details"""
        self.client.force_authenticate(user=self.admin_user)
        response = self.client.get(self.get_user_detail_url(self.regular_user.id))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["email"], "user@example.com")
        self.assertEqual(response.data["first_name"], "Regular")
        self.assertEqual(response.data["last_name"], "User")

    def test_update_user(self):
        """Should update user with valid data"""
        self.client.force_authenticate(user=self.admin_user)

        updated_data = {
            "first_name": "Updated",
            "last_name": "Name",
            "email": "updated@example.com",
            "mobile_no": "9999999999",
            "password": "newpassword123",
        }

        response = self.client.put(
            self.get_user_detail_url(self.regular_user.id),
            data=updated_data,
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.regular_user.refresh_from_db()
        self.assertEqual(self.regular_user.email, "updated@example.com")
        self.assertEqual(self.regular_user.first_name, "Updated")
        self.assertEqual(self.regular_user.last_name, "Name")
        self.assertEqual(self.regular_user.mobile_no, "9999999999")
        self.assertTrue(self.regular_user.check_password("newpassword123"))

    def test_partial_update_user(self):
        """Should partially update user with PATCH"""
        self.client.force_authenticate(user=self.admin_user)

        patch_data = {
            "first_name": "Patched",
            "mobile_no": "8888888888",
        }

        response = self.client.patch(
            self.get_user_detail_url(self.regular_user.id),
            data=patch_data,
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.regular_user.refresh_from_db()
        self.assertEqual(self.regular_user.first_name, "Patched")
        self.assertEqual(self.regular_user.mobile_no, "8888888888")
        # Last name should remain unchanged
        self.assertEqual(self.regular_user.last_name, "User")

    def test_delete_user(self):
        """Should delete user"""
        self.client.force_authenticate(user=self.admin_user)

        response = self.client.delete(self.get_user_detail_url(self.another_user.id))

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(User.objects.count(), 2)  # One user deleted


class UserFilterTests(UserAPITestCase):
    """Tests for filtering users"""

    def test_filter_users_by_email(self):
        """Should filter users by email"""
        self.client.force_authenticate(user=self.admin_user)

        response = self.client.get(f"{self.users_list_url}?search=admin@example.com")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["results"]), 1)
        self.assertEqual(response.data["results"][0]["email"], "admin@example.com")

    def test_filter_users_by_name(self):
        """Should filter users by name"""
        self.client.force_authenticate(user=self.admin_user)

        response = self.client.get(f"{self.users_list_url}?search=Regular")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["results"]), 1)
        self.assertEqual(response.data["results"][0]["first_name"], "Regular")


class UserMeEndpointTests(UserAPITestCase):
    """Tests for the 'me' endpoint"""

    def test_get_current_user(self):
        """Should return the current authenticated user's details"""
        self.client.force_authenticate(user=self.regular_user)
        response = self.client.get(self.get_me_url())

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["id"], self.regular_user.id)
        self.assertEqual(response.data["email"], "user@example.com")
        self.assertEqual(response.data["first_name"], "Regular")
        self.assertEqual(response.data["last_name"], "User")
        self.assertEqual(response.data["full_name"], "Regular User")

    def test_me_endpoint_unauthenticated(self):
        """Unauthenticated user should not be able to access 'me' endpoint"""
        self.client.logout()
        response = self.client.get(self.get_me_url())

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


class AuthenticationTests(APITestCase):
    """Tests for authentication endpoints"""

    def setUp(self):
        # Create test user
        self.user = User.objects.create_user(
            email="testuser@example.com",
            password="testpassword123",
            first_name="Test",
            last_name="User",
        )

        self.client = APIClient()
        self.token_url = reverse("token_obtain_pair")
        self.token_refresh_url = reverse("token_refresh")

    def test_obtain_token_valid_credentials(self):
        """Should return tokens with valid credentials"""
        data = {"email": "testuser@example.com", "password": "testpassword123"}

        response = self.client.post(self.token_url, data, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_obtain_token_invalid_credentials(self):
        """Should not return tokens with invalid credentials"""
        data = {"email": "testuser@example.com", "password": "wrongpassword"}

        response = self.client.post(self.token_url, data, format="json")

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_refresh_token(self):
        """Should return new access token with valid refresh token"""
        # First obtain tokens
        data = {"email": "testuser@example.com", "password": "testpassword123"}

        response = self.client.post(self.token_url, data, format="json")
        refresh_token = response.data["refresh"]

        # Then use refresh token to get new access token
        refresh_data = {"refresh": refresh_token}
        response = self.client.post(self.token_refresh_url, refresh_data, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)

    def test_refresh_token_invalid(self):
        """Should not refresh token with invalid refresh token"""
        refresh_data = {"refresh": "invalid_refresh_token"}
        response = self.client.post(self.token_refresh_url, refresh_data, format="json")

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

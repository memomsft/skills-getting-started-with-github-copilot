import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from src.app import activities, app


class UnregisterTests(unittest.TestCase):
    def setUp(self):
        self.activities = {
            "Chess Club": {"participants": ["one@example.com", "two+chess@example.com"]},
            "Art Club": {"participants": ["two+chess@example.com"]},
        }
        self.patcher = patch.dict(activities, self.activities, clear=True)
        self.patcher.start()
        self.addCleanup(self.patcher.stop)
        self.client = TestClient(app)

    def test_unregister_removes_only_selected_participant_and_activity(self):
        response = self.client.delete(
            "/activities/Chess%20Club/signup", params={"email": "two+chess@example.com"}
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(activities["Chess Club"]["participants"], ["one@example.com"])
        self.assertEqual(activities["Art Club"]["participants"], ["two+chess@example.com"])

    def test_missing_activity_or_participant_does_not_change_signups(self):
        for path, email in [
            ("/activities/Unknown/signup", "one@example.com"),
            ("/activities/Chess%20Club/signup", "missing@example.com"),
        ]:
            with self.subTest(path=path, email=email):
                response = self.client.delete(path, params={"email": email})
                self.assertEqual(response.status_code, 404)

        self.assertEqual(
            activities["Chess Club"]["participants"],
            ["one@example.com", "two+chess@example.com"],
        )

    def test_email_is_required(self):
        response = self.client.delete("/activities/Chess%20Club/signup")
        self.assertEqual(response.status_code, 422)


if __name__ == "__main__":
    unittest.main()

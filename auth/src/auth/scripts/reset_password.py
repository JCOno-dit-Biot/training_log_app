from getpass import getpass

import httpx


email = input("Email: ")
old_password = getpass("Current password: ")
new_password = getpass("New password: ")
confirmation = getpass("Confirm new password: ")

if new_password != confirmation:
    raise SystemExit("Passwords do not match")

response = httpx.post(
    "https://<your-domain-name>/auth/reset-password",
    data={
        "email": email,
        "old_password": old_password,
        "new_password": new_password,
    },
    timeout=10,
)

print(response.status_code)
print(response.text)
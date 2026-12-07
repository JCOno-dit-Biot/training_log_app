###
# Registration script main to be run directly from auth container
# /register is not exposed externally
# This script still allows creating new accounts for an admin
###

import argparse
from getpass import getpass

from auth.models.user import UsersIn
from auth.services.userService import UserService


def main():
    parser = argparse.ArgumentParser()

    parser.add_argument("--email", required=True)
    parser.add_argument("--kennel", required=True)

    args = parser.parse_args()

    # prompt for password without exposing in the shell history
    password = getpass("Password: ")
    confirmation = getpass("Confirm password: ")

    if password != confirmation:
        raise ValueError("Passwords do not match")

    if not password.strip():
        raise ValueError("Password cannot be empty")

    user = UsersIn(
        email=args.email,
        password=password,
        kennel_name=args.kennel,
    )

    service = UserService()
    # reuse service register function
    user_id = service.register(user)

    if user_id is False:
        raise ValueError("User already exists")

    print(f"User successfully registered: {user_id}")


if __name__ == "__main__":
    main()
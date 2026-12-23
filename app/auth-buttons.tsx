"use client";

import { authClient } from "@/lib/auth-client";

export function SignInButton() {
  return (
    <button
      className="btn btn-primary"
      onClick={() => authClient.signIn.social({ provider: "google", callbackURL: "/" })}
    >
      Sign in with Google
    </button>
  );
}

export function SignOutButton() {
  return (
    <button
      className="btn"
      onClick={async () => {
        await authClient.signOut();
        window.location.reload();
      }}
    >
      Sign out
    </button>
  );
}

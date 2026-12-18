"use client";

import { authClient } from "@/lib/auth-client";

export function SignInButton() {
  return (
    <button
      className="bg-blue-600 text-white rounded px-4 py-2"
      onClick={() => authClient.signIn.social({ provider: "google", callbackURL: "/" })}
    >
      Sign in with Google
    </button>
  );
}

export function SignOutButton() {
  return (
    <button
      className="border rounded px-4 py-2"
      onClick={async () => {
        await authClient.signOut();
        window.location.reload();
      }}
    >
      Sign out
    </button>
  );
}
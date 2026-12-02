import * as React from "react";
import { apiFetch } from "../api";

export type GoogleSignInAvailability = "unknown" | "enabled" | "disabled";

/**
 * Asks the API whether Google OAuth credentials are configured. While the
 * answer is unknown (or if the check fails) the Google button stays visible so
 * a transient network error never hides a working sign-in option.
 */
export function useGoogleSignInAvailability(): GoogleSignInAvailability {
  const [availability, setAvailability] =
    React.useState<GoogleSignInAvailability>("unknown");

  React.useEffect(() => {
    let active = true;
    apiFetch<{ googleAuthEnabled?: boolean }>("/api/health")
      .then(({ data }) => {
        if (active) {
          setAvailability(data.googleAuthEnabled ? "enabled" : "disabled");
        }
      })
      .catch(() => {
        if (active) setAvailability("unknown");
      });
    return () => {
      active = false;
    };
  }, []);

  return availability;
}

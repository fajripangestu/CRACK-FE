const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export async function logout() {
  const tokenCookie = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith("token="));
  const token = tokenCookie
    ? decodeURIComponent(tokenCookie.slice("token=".length))
    : null;

  try {
    if (token) {
      const response = await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "X-Client-Timezone": Intl.DateTimeFormat().resolvedOptions().timeZone,
          "X-Client-Language": navigator.language,
          "X-Screen-Width": String(window.screen.width),
          "X-Screen-Height": String(window.screen.height),
        },
        keepalive: true,
      });

      if (!response.ok) {
        throw new Error(`Logout activity request failed: ${response.status}`);
      }
    }
  } catch (error) {
    console.error("Gagal mencatat aktivitas logout:", error);
  } finally {
    document.cookie = "token=; Path=/; Max-Age=0";
    window.location.href = "/login";
  }
}

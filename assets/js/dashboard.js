
// NexLi - Dashboard Authentication and Account Protection

(async function () {
  const client = window.supabaseClient;

  if (!client) {
    window.location.replace("login.html");
    return;
  }

  const CUSTOMER_PAGE = "customer-dashboard.html";
  const SELLER_PAGE = "seller-dashboard.html";

  const currentPage = window.location.pathname.split("/").pop();

  try {
    // Confirm that a real authenticated session exists.
    const { data: userData, error: userError } = await client.auth.getUser();

    if (userError || !userData.user) {
      window.location.replace("login.html");
      return;
    }

    const user = userData.user;

    // Retrieve the user's actual database role and profile.
    const { data: profile, error: profileError } = await client
      .from("profiles")
      .select("full_name, email, role")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      throw profileError || new Error("Account profile not found.");
    }

    // Redirect users to the dashboard appropriate to their role.
    if (profile.role === "seller" && currentPage !== SELLER_PAGE) {
      window.location.replace(SELLER_PAGE);
      return;
    }

    if (profile.role === "customer" && currentPage !== CUSTOMER_PAGE) {
      window.location.replace(CUSTOMER_PAGE);
      return;
    }

    // Make the authenticated account available to dashboard scripts.
    window.nexliCurrentUser = user;
    window.nexliCurrentProfile = profile;

    // Fill any dashboard elements marked with these attributes.
    document.querySelectorAll("[data-nexli-name]").forEach(element => {
      element.textContent = profile.full_name || "NexLi Member";
    });

    document.querySelectorAll("[data-nexli-email]").forEach(element => {
      element.textContent = profile.email || user.email || "";
    });

    document.querySelectorAll("[data-nexli-role]").forEach(element => {
      element.textContent = profile.role;
    });

    // Connect logout controls.
    document.querySelectorAll("[data-nexli-logout]").forEach(element => {
      element.addEventListener("click", async event => {
        event.preventDefault();

        const { error } = await client.auth.signOut();

        if (error) {
          alert("Unable to sign out: " + error.message);
          return;
        }

        window.location.replace("login.html");
      });
    });

  } catch (error) {
    console.error("NexLi dashboard authentication error:", error);
    alert("We couldn't verify your account. Please sign in again.");

    await client.auth.signOut();
    window.location.replace("login.html");
  }
})();

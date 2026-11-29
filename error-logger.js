

async function logErrorToSupabase(message, stackTrace, source) {
  try {
    const { data: { session } } = await supabaseClient.auth.getSession();
    await supabaseClient.from("error_logs").insert({
      source: source || "website",
      message: String(message).slice(0, 2000),
      stack_trace: stackTrace ? String(stackTrace).slice(0, 4000) : null,
      page_or_screen: window.location.pathname,
      user_id: session ? session.user.id : null,
      user_agent: navigator.userAgent
    });
  } catch (loggingError) {

    console.error("Failed to log error to Supabase:", loggingError);
  }
}


window.addEventListener("error", (event) => {
  logErrorToSupabase(
    event.message,
    event.error ? event.error.stack : null,
    "website"
  );
});

window.addEventListener("unhandledrejection", (event) => {
  const reason = event.reason;
  logErrorToSupabase(
    reason && reason.message ? reason.message : String(reason),
    reason && reason.stack ? reason.stack : null,
    "website"
  );
});


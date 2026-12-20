export const analyticsEn = {
  common: {
    back: "Back",
    cancel: "Cancel",
    connect: "Connect",
    connected: "Connected",
    disconnect: "Disconnect",
    retry: "Retry",
  },
  providers: {
    google_analytics: {
      change_label: "Change property",
      disconnect_site: "Disconnect property",
      change_site: "Change property",
      change_site_or_key: "Change property or key",
    },
    posthog: {
      change_label: "Change project",
      disconnect_site: "Disconnect project",
      change_site: "Change project",
      change_site_or_key: "Change project or key",
    },
    umami: {
      change_label: "Change website",
      disconnect_site: "Disconnect website",
      change_site: "Change website",
      change_site_or_key: "Change website or key",
    },
    plausible: {
      change_label: "Change site",
      disconnect_site: "Disconnect site",
      change_site: "Change site",
      change_site_or_key: "Change site or key",
    },
  },
  settings: {
    title: "Analytics",
    connect_provider: "Connect provider",
    loading: "Loading analytics",
    load_error: "Couldn't load this project's analytics.",
    empty_title: "No analytics connected",
    empty_desc:
      "See organic traffic and conversions on the dashboard and in your agents.",
    grid_label: "Analytics providers",
    col_provider: "Provider",
    col_status: "Status",
    status_active: "Active",
    status_connected: "Connected",
    actions_for: "Actions for {name}",
    make_active: "Make active",
    activated_toast: "{name} is now active",
    disconnected_toast: "{name} disconnected",
    disconnect_title: "Disconnect {name}?",
    disconnect_confirm: "Disconnect",
    disconnect_stops: "OpenSEO stops reading {name} for this project.",
    disconnect_next: "{stops} {next} becomes the active provider.",
    disconnect_none:
      "{stops} The dashboard and your agents will have no analytics until you connect a provider.",
    dialog_title_pick: "Connect analytics",
    dialog_title_connect: "Connect {name}",
    dialog_title_edit: "{name}: {action}",
    dialog_desc_edit: "Now reading {target}.",
  },
  connection: {
    loading: "Loading connection",
    check_error: "Couldn't check this project's connection.",
    gateway_not_set_up_title: "{name} isn't set up on your Every App gateway.",
    gateway_not_set_up_body_prefix:
      "An owner or admin adds a {name} API key with",
    secret_not_set_title: "BETTER_AUTH_SECRET not set.",
    secret_not_set_body:
      "Set BETTER_AUTH_SECRET to a random string of at least 32 characters on this OpenSEO deployment. It encrypts saved {name} API keys.",
    ask_admin_connect:
      "Ask an organization owner or admin to connect {name} for this project.",
    ask_admin_change:
      "Ask an organization owner or admin to change {name} for this project.",
    connected_toast: "{name} connected",
    disconnected_toast: "{name} disconnected from this project",
    disconnect_title: "Disconnect {name}?",
    disconnect_confirm: "Disconnect",
    disconnect_body: "OpenSEO stops reading {name} for this project.",
    connected_badge: "Connected",
    key_ending: "Key ending {hint}",
  },
  umami: {
    location_cloud: "Umami Cloud",
    location_self_hosted: "Self-hosted",
    api_key_invalid: "Paste an Umami API key.",
    host_required: "Enter your Umami address.",
    instance_label: "Umami instance",
    host_label: "Umami address",
    host_placeholder: "https://umami.example.com",
    api_key_label: "API key",
    api_key_desc:
      "Create one in Umami under Settings, API keys, as a user who can view the website.",
    find_websites: "Find websites",
    empty_websites: "This key can't see any Umami websites.",
    website_label: "Umami website",
    problems: {
      host_rejected:
        "OpenSEO can't reach that address. Use your instance's public https address.",
      self_hosted_unavailable:
        "This OpenSEO install can connect Umami Cloud only.",
      key_rejected:
        "Umami rejected this key. Self-hosted Umami needs version 3.4 or later for API keys.",
      plan_required: "This Umami plan doesn't include API access.",
      site_not_found: "This key can't see that website.",
      unreachable: "Couldn't reach Umami. Check the address and try again.",
    },
  },
  posthog: {
    region_us: "US Cloud",
    region_eu: "EU Cloud",
    region_self_hosted: "Self-hosted",
    api_key_invalid: "Use a personal API key. It starts with phx_.",
    host_required: "Enter your PostHog address.",
    region_label: "PostHog region",
    host_label: "PostHog address",
    host_placeholder: "https://posthog.example.com",
    api_key_label: "Personal API key",
    api_key_placeholder: "phx_…",
    api_key_desc: "Give it read access to projects and queries.",
    api_key_link: "Create one in PostHog",
    find_projects: "Find projects",
    empty_projects: "This key can't see any PostHog projects.",
    project_label: "PostHog project",
    problems: {
      host_rejected:
        "OpenSEO can't reach that address. Use your instance's public https address.",
      self_hosted_unavailable:
        "This OpenSEO install can connect PostHog Cloud only.",
      key_rejected:
        "PostHog rejected this key. Check that it can read projects and run queries.",
      plan_required: "This PostHog plan doesn't include API access.",
      site_not_found: "This key can't see that project.",
      unreachable: "Couldn't reach PostHog. Check the address and try again.",
    },
  },
  plausible: {
    location_cloud: "Plausible Cloud",
    location_self_hosted: "Community Edition",
    api_key_invalid: "Paste a Plausible Stats API key.",
    site_domain_invalid:
      "Enter the site's domain as Plausible shows it, such as example.com.",
    host_required: "Enter your Plausible address.",
    instance_label: "Plausible instance",
    host_label: "Plausible address",
    host_placeholder: "https://plausible.example.com",
    api_key_label: "Stats API key",
    api_key_desc: "Create one in Plausible under Account settings, API keys.",
    site_domain_label: "Site domain",
    site_domain_placeholder: "example.com",
    site_domain_desc: "As it appears in your Plausible site list.",
    time_zone_label: "Site time zone",
    problems: {
      host_rejected:
        "OpenSEO can't reach that address. Use your instance's public https address.",
      self_hosted_unavailable:
        "This OpenSEO install can connect Plausible Cloud only.",
      key_rejected:
        "Plausible rejected this key for that site. Check the domain matches the site in Plausible and the key is a Stats API key.",
      plan_required:
        "This Plausible plan doesn't include the Stats API. On Plausible Cloud it's part of the Business plan.",
      site_not_found: "Plausible has no site with that domain.",
      unreachable: "Couldn't reach Plausible. Check the address and try again.",
    },
  },
  dashboard: {
    title: "Organic traffic",
    last_28_days: "last 28 days",
    vs_previous_28_days: "vs the previous 28 days",
    pts_unit: " pts",
    manage: "Manage",
    load_error: "Couldn't load {name} data",
    connection_lost: "{name} stopped accepting this project's connection",
    reconnect: "Reconnect in settings",
    no_traffic: "No organic search traffic recorded in the last 28 days yet.",
    trend_label: "Daily organic {metric}",
    connect_heading: "Which analytics do you use?",
    connect_desc:
      "Bring your organic traffic and conversions into your dashboard.",
    dismiss: "Dismiss",
    dismiss_toast_title: "Use another analytics provider?",
    dismiss_toast_desc:
      "Connect its MCP server to your AI agent to work with your analytics data.",
  },
};

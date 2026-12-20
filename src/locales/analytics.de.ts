import type { analyticsEn } from "./analytics.en";

export const analyticsDe: typeof analyticsEn = {
  common: {
    back: "Zurück",
    cancel: "Abbrechen",
    connect: "Verbinden",
    connected: "Verbunden",
    disconnect: "Trennen",
    retry: "Erneut versuchen",
  },
  providers: {
    google_analytics: {
      change_label: "Property ändern",
      disconnect_site: "Property trennen",
      change_site: "Property ändern",
      change_site_or_key: "Property oder Schlüssel ändern",
    },
    posthog: {
      change_label: "Projekt ändern",
      disconnect_site: "Projekt trennen",
      change_site: "Projekt ändern",
      change_site_or_key: "Projekt oder Schlüssel ändern",
    },
    umami: {
      change_label: "Website ändern",
      disconnect_site: "Website trennen",
      change_site: "Website ändern",
      change_site_or_key: "Website oder Schlüssel ändern",
    },
    plausible: {
      change_label: "Website ändern",
      disconnect_site: "Website trennen",
      change_site: "Website ändern",
      change_site_or_key: "Website oder Schlüssel ändern",
    },
  },
  settings: {
    title: "Analytics",
    connect_provider: "Anbieter verbinden",
    loading: "Analytics wird geladen",
    load_error:
      "Die Analytics-Daten dieses Projekts konnten nicht geladen werden.",
    empty_title: "Keine Analytics verbunden",
    empty_desc:
      "Sieh dir organischen Traffic und Conversions im Dashboard und in deinen Agenten an.",
    grid_label: "Analytics-Anbieter",
    col_provider: "Anbieter",
    col_status: "Status",
    status_active: "Aktiv",
    status_connected: "Verbunden",
    actions_for: "Aktionen für {name}",
    make_active: "Aktiv setzen",
    activated_toast: "{name} ist jetzt aktiv",
    disconnected_toast: "{name} getrennt",
    disconnect_title: "{name} trennen?",
    disconnect_confirm: "Trennen",
    disconnect_stops: "OpenSEO liest {name} für dieses Projekt nicht mehr aus.",
    disconnect_next: "{stops} {next} wird der aktive Anbieter.",
    disconnect_none:
      "{stops} Das Dashboard und deine Agenten haben keine Analytics-Daten, bis du einen Anbieter verbindest.",
    dialog_title_pick: "Analytics verbinden",
    dialog_title_connect: "{name} verbinden",
    dialog_title_edit: "{name}: {action}",
    dialog_desc_edit: "Aktuell verbunden mit {target}.",
  },
  connection: {
    loading: "Verbindung wird geladen",
    check_error: "Die Verbindung dieses Projekts konnte nicht geprüft werden.",
    gateway_not_set_up_title:
      "{name} ist in deinem Every App Gateway nicht eingerichtet.",
    gateway_not_set_up_body_prefix:
      "Ein Inhaber oder Admin hinterlegt einen {name}-API-Schlüssel mit",
    secret_not_set_title: "BETTER_AUTH_SECRET nicht gesetzt.",
    secret_not_set_body:
      "Setze BETTER_AUTH_SECRET in dieser OpenSEO-Installation auf eine zufällige Zeichenfolge mit mindestens 32 Zeichen. Damit werden gespeicherte {name}-API-Schlüssel verschlüsselt.",
    ask_admin_connect:
      "Bitte einen Inhaber oder Admin der Organisation, {name} für dieses Projekt zu verbinden.",
    ask_admin_change:
      "Bitte einen Inhaber oder Admin der Organisation, {name} für dieses Projekt zu ändern.",
    connected_toast: "{name} verbunden",
    disconnected_toast: "{name} von diesem Projekt getrennt",
    disconnect_title: "{name} trennen?",
    disconnect_confirm: "Trennen",
    disconnect_body: "OpenSEO liest {name} für dieses Projekt nicht mehr aus.",
    connected_badge: "Verbunden",
    key_ending: "Schlüssel endet auf {hint}",
  },
  umami: {
    location_cloud: "Umami Cloud",
    location_self_hosted: "Selbst gehostet",
    api_key_invalid: "Füge einen Umami-API-Schlüssel ein.",
    host_required: "Gib deine Umami-Adresse ein.",
    instance_label: "Umami-Instanz",
    host_label: "Umami-Adresse",
    host_placeholder: "https://umami.example.com",
    api_key_label: "API-Schlüssel",
    api_key_desc:
      "Erstelle einen in Umami unter Einstellungen → API-Schlüssel als Benutzer mit Leserechten für die Website.",
    find_websites: "Websites suchen",
    empty_websites: "Dieser Schlüssel hat keinen Zugriff auf Umami-Websites.",
    website_label: "Umami-Website",
    problems: {
      host_rejected:
        "OpenSEO kann diese Adresse nicht erreichen. Verwende die öffentliche https-Adresse deiner Instanz.",
      self_hosted_unavailable:
        "Diese OpenSEO-Installation kann nur Umami Cloud verbinden.",
      key_rejected:
        "Umami hat diesen Schlüssel abgelehnt. Selbst gehostetes Umami benötigt für API-Schlüssel Version 3.4 oder neuer.",
      plan_required: "Dieser Umami-Tarif enthält keinen API-Zugriff.",
      site_not_found: "Dieser Schlüssel kann diese Website nicht sehen.",
      unreachable:
        "Umami konnte nicht erreicht werden. Prüfe die Adresse und versuche es erneut.",
    },
  },
  posthog: {
    region_us: "US Cloud",
    region_eu: "EU Cloud",
    region_self_hosted: "Selbst gehostet",
    api_key_invalid:
      "Verwende einen persönlichen API-Schlüssel. Er beginnt mit phx_.",
    host_required: "Gib deine PostHog-Adresse ein.",
    region_label: "PostHog-Region",
    host_label: "PostHog-Adresse",
    host_placeholder: "https://posthog.example.com",
    api_key_label: "Persönlicher API-Schlüssel",
    api_key_placeholder: "phx_…",
    api_key_desc: "Gib ihm Lesezugriff auf Projekte und Abfragen.",
    api_key_link: "In PostHog erstellen",
    find_projects: "Projekte suchen",
    empty_projects: "Dieser Schlüssel hat keinen Zugriff auf PostHog-Projekte.",
    project_label: "PostHog-Projekt",
    problems: {
      host_rejected:
        "OpenSEO kann diese Adresse nicht erreichen. Verwende die öffentliche https-Adresse deiner Instanz.",
      self_hosted_unavailable:
        "Diese OpenSEO-Installation kann nur PostHog Cloud verbinden.",
      key_rejected:
        "PostHog hat diesen Schlüssel abgelehnt. Prüfe, ob er Projekte lesen und Abfragen ausführen darf.",
      plan_required: "Dieser PostHog-Tarif enthält keinen API-Zugriff.",
      site_not_found: "Dieser Schlüssel kann dieses Projekt nicht sehen.",
      unreachable:
        "PostHog konnte nicht erreicht werden. Prüfe die Adresse und versuche es erneut.",
    },
  },
  plausible: {
    location_cloud: "Plausible Cloud",
    location_self_hosted: "Community Edition",
    api_key_invalid: "Füge einen Plausible Stats-API-Schlüssel ein.",
    site_domain_invalid:
      "Gib die Domain so ein, wie Plausible sie anzeigt, z.B. example.com.",
    host_required: "Gib deine Plausible-Adresse ein.",
    instance_label: "Plausible-Instanz",
    host_label: "Plausible-Adresse",
    host_placeholder: "https://plausible.example.com",
    api_key_label: "Stats-API-Schlüssel",
    api_key_desc:
      "Erstelle einen in Plausible unter Kontoeinstellungen → API-Schlüssel.",
    site_domain_label: "Website-Domain",
    site_domain_placeholder: "example.com",
    site_domain_desc: "Wie sie in deiner Plausible-Website-Liste erscheint.",
    time_zone_label: "Zeitzone der Website",
    problems: {
      host_rejected:
        "OpenSEO kann diese Adresse nicht erreichen. Verwende die öffentliche https-Adresse deiner Instanz.",
      self_hosted_unavailable:
        "Diese OpenSEO-Installation kann nur Plausible Cloud verbinden.",
      key_rejected:
        "Plausible hat diesen Schlüssel für diese Website abgelehnt. Prüfe, ob die Domain übereinstimmt und es sich um einen Stats-API-Schlüssel handelt.",
      plan_required:
        "Dieser Plausible-Tarif enthält keine Stats-API. In Plausible Cloud ist sie Teil des Business-Tarifs.",
      site_not_found: "Plausible hat keine Website mit dieser Domain.",
      unreachable:
        "Plausible konnte nicht erreicht werden. Prüfe die Adresse und versuche es erneut.",
    },
  },
  dashboard: {
    title: "Organischer Traffic",
    last_28_days: "letzte 28 Tage",
    vs_previous_28_days: "im Vergleich zu den vorherigen 28 Tagen",
    pts_unit: " Pkt.",
    manage: "Verwalten",
    load_error: "{name}-Daten konnten nicht geladen werden",
    connection_lost:
      "{name} akzeptiert die Verbindung dieses Projekts nicht mehr",
    reconnect: "In den Einstellungen neu verbinden",
    no_traffic:
      "In den letzten 28 Tagen wurde noch kein organischer Suchtraffic erfasst.",
    trend_label: "Täglich organisch: {metric}",
    connect_heading: "Welches Analytics-Tool nutzt du?",
    connect_desc:
      "Hole dir deinen organischen Traffic und Conversions direkt ins Dashboard.",
    dismiss: "Ausblenden",
    dismiss_toast_title: "Einen anderen Analytics-Anbieter nutzen?",
    dismiss_toast_desc:
      "Verbinde dessen MCP-Server mit deinem KI-Agenten, um mit deinen Analytics-Daten zu arbeiten.",
  },
};

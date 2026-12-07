use net_ninja::db::run_pending_migrations;
use net_ninja::models::{CreateSmtpConfigRequest, SmtpSecurity, SmtpVendor, UpdateSmtpConfigRequest};
use net_ninja::services::SmtpConfigService;
use sqlx::sqlite::SqlitePoolOptions;

#[test]
fn legacy_use_tls_maps_to_security() {
    assert_eq!(SmtpSecurity::from_use_tls(false, 587), SmtpSecurity::None);
    assert_eq!(SmtpSecurity::from_use_tls(true, 465), SmtpSecurity::Tls);
    assert_eq!(SmtpSecurity::from_use_tls(true, 587), SmtpSecurity::Starttls);
    assert!(!SmtpSecurity::None.uses_tls());
    assert!(SmtpSecurity::Ews.uses_tls());
}

fn create_req(name: &str, vendor: SmtpVendor, security: Option<SmtpSecurity>, use_tls: Option<bool>) -> CreateSmtpConfigRequest {
    CreateSmtpConfigRequest {
        name: name.into(),
        host: String::new(),
        port: None,
        vendor: Some(vendor),
        username: Some("user@example.com".into()),
        password: Some("secret".into()),
        from_email: "user@example.com".into(),
        from_name: None,
        use_tls,
        security,
        is_default: None,
        is_active: None,
    }
}

#[tokio::test]
async fn security_is_stored_and_kept_in_sync_with_use_tls() {
    let pool = SqlitePoolOptions::new().max_connections(1).connect("sqlite::memory:").await.unwrap();
    run_pending_migrations(&pool).await.unwrap();

    let o365 = SmtpConfigService::create(&pool, create_req("o365", SmtpVendor::Outlook365, None, None), None).await.unwrap();
    assert_eq!((o365.host.as_str(), o365.port, o365.security, o365.use_tls), ("smtp.office365.com", 587, SmtpSecurity::Starttls, true));

    let mut ews = create_req("ews", SmtpVendor::Custom, Some(SmtpSecurity::Ews), None);
    ews.host = "mail.example.com".into();
    ews.port = Some(443);
    let ews = SmtpConfigService::create(&pool, ews, None).await.unwrap();
    assert_eq!((ews.security, ews.port), (SmtpSecurity::Ews, 443));

    // A caller that only sends useTls (the web admin) keeps an EWS server on EWS.
    let legacy = UpdateSmtpConfigRequest {
        name: None, host: None, port: None, vendor: None, username: None, password: None,
        from_email: None, from_name: None, use_tls: Some(false), security: None, is_default: None, is_active: None,
    };
    let ews = SmtpConfigService::update(&pool, ews.id, legacy, None).await.unwrap();
    assert_eq!(ews.security, SmtpSecurity::Ews);

    let legacy_create = SmtpConfigService::create(&pool, create_req("gmail", SmtpVendor::Gmail, None, Some(true)), None).await.unwrap();
    assert_eq!((legacy_create.port, legacy_create.security), (465, SmtpSecurity::Tls));
}

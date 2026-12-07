use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use validator::Validate;

/// Preset that fills host, port and security, as in Andalusia Assist.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "TEXT", rename_all = "lowercase")]
#[serde(rename_all = "lowercase")]
pub enum SmtpVendor {
    Custom,
    Gmail,
    Outlook365,
}

impl Default for SmtpVendor {
    fn default() -> Self {
        Self::Gmail
    }
}

/// How the server is reached: plain SMTP, STARTTLS (587), implicit TLS (465) or Exchange Web Services over HTTPS.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "TEXT", rename_all = "lowercase")]
#[serde(rename_all = "lowercase")]
pub enum SmtpSecurity {
    None,
    Starttls,
    Tls,
    Ews,
}

impl SmtpSecurity {
    /// Mode for callers that still send only `useTls`: 465 is implicit TLS, other ports STARTTLS.
    pub fn from_use_tls(use_tls: bool, port: i32) -> Self {
        match (use_tls, port) {
            (false, _) => Self::None,
            (true, 465) => Self::Tls,
            (true, _) => Self::Starttls,
        }
    }

    pub fn uses_tls(self) -> bool {
        self != Self::None
    }
}

impl SmtpVendor {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Custom => "custom",
            Self::Gmail => "gmail",
            Self::Outlook365 => "outlook365",
        }
    }
}

pub struct VendorConfig {
    pub default_host: &'static str,
    pub default_port: i32,
    pub default_security: SmtpSecurity,
    pub requires_authentication: bool,
}

impl SmtpVendor {
    pub fn config(&self) -> VendorConfig {
        match self {
            Self::Custom => VendorConfig {
                default_host: "",
                default_port: 587,
                default_security: SmtpSecurity::Starttls,
                requires_authentication: false,
            },
            Self::Gmail => VendorConfig {
                default_host: "smtp.gmail.com",
                default_port: 465,
                default_security: SmtpSecurity::Tls,
                requires_authentication: true,
            },
            Self::Outlook365 => VendorConfig {
                default_host: "smtp.office365.com",
                default_port: 587,
                default_security: SmtpSecurity::Starttls,
                requires_authentication: true,
            },
        }
    }

    pub fn validate(&self, req: &CreateSmtpConfigRequest) -> Result<(), String> {
        if req.host.is_empty() {
            return Err(format!("{} requires host configuration", self.as_str()));
        }

        let blank = |value: &Option<String>| value.as_deref().is_none_or(str::is_empty);
        if self.config().requires_authentication {
            if blank(&req.username) {
                return Err(format!("{} requires username", self.as_str()));
            }
            if blank(&req.password) {
                return Err(format!("{} requires password", self.as_str()));
            }
        }

        Ok(())
    }
}

#[derive(Debug, Clone, FromRow, Serialize, Deserialize)]
pub struct SmtpConfig {
    pub id: i32,
    pub name: String,
    pub host: String,
    pub port: i32,
    pub vendor: SmtpVendor,
    pub username: Option<String>,
    #[serde(skip_serializing)]
    pub password: Option<String>,
    #[serde(rename = "senderEmail")]
    pub from_email: String,
    #[serde(rename = "senderName")]
    pub from_name: Option<String>,
    #[serde(rename = "useTls")]
    pub use_tls: bool,
    pub security: SmtpSecurity,
    #[serde(rename = "isDefault")]
    pub is_default: bool,
    #[serde(rename = "isActive")]
    pub is_active: bool,
    #[serde(rename = "createdAt")]
    pub created_at: DateTime<Utc>,
    #[serde(rename = "updatedAt")]
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Deserialize, Validate)]
pub struct CreateSmtpConfigRequest {
    #[validate(length(min = 1, max = 255))]
    pub name: String,
    #[validate(length(min = 1, max = 255))]
    pub host: String,
    #[validate(range(min = 1, max = 65535))]
    pub port: Option<i32>,
    #[serde(rename = "vendor")]
    pub vendor: Option<SmtpVendor>,
    #[validate(length(max = 255))]
    pub username: Option<String>,
    #[validate(length(max = 255))]
    pub password: Option<String>,
    #[validate(email, length(max = 255))]
    #[serde(rename = "senderEmail")]
    pub from_email: String,
    #[validate(length(max = 255))]
    #[serde(rename = "senderName")]
    pub from_name: Option<String>,
    #[serde(rename = "useTls")]
    pub use_tls: Option<bool>,
    pub security: Option<SmtpSecurity>,
    #[serde(rename = "isDefault")]
    pub is_default: Option<bool>,
    #[serde(rename = "isActive")]
    pub is_active: Option<bool>,
}

#[derive(Debug, Deserialize, Validate)]
pub struct UpdateSmtpConfigRequest {
    #[validate(length(min = 1, max = 255))]
    pub name: Option<String>,
    #[validate(length(min = 1, max = 255))]
    pub host: Option<String>,
    #[validate(range(min = 1, max = 65535))]
    pub port: Option<i32>,
    #[serde(rename = "vendor")]
    pub vendor: Option<SmtpVendor>,
    #[validate(length(max = 255))]
    pub username: Option<String>,
    #[validate(length(max = 255))]
    pub password: Option<String>,
    #[validate(email, length(max = 255))]
    #[serde(rename = "senderEmail")]
    pub from_email: Option<String>,
    #[validate(length(max = 255))]
    #[serde(rename = "senderName")]
    pub from_name: Option<String>,
    #[serde(rename = "useTls")]
    pub use_tls: Option<bool>,
    pub security: Option<SmtpSecurity>,
    #[serde(rename = "isDefault")]
    pub is_default: Option<bool>,
    #[serde(rename = "isActive")]
    pub is_active: Option<bool>,
}

#[derive(Debug, Deserialize, Validate)]
pub struct SmtpConfigTestRequest {
    #[validate(length(min = 1, max = 255))]
    pub name: String,
    #[validate(length(min = 1, max = 255))]
    pub host: String,
    #[validate(range(min = 1, max = 65535))]
    pub port: i32,
    #[serde(rename = "vendor")]
    pub vendor: Option<SmtpVendor>,
    #[validate(length(max = 255))]
    pub username: Option<String>,
    #[validate(length(max = 255))]
    pub password: Option<String>,
    #[validate(email, length(max = 255))]
    #[serde(rename = "senderEmail")]
    pub sender_email: String,
    #[validate(length(max = 255))]
    #[serde(rename = "senderName")]
    pub sender_name: Option<String>,
    #[serde(rename = "useTls")]
    pub use_tls: Option<bool>,
    pub security: Option<SmtpSecurity>,
    #[validate(email, length(max = 255))]
    #[serde(rename = "testRecipient")]
    pub test_recipient: String,
}

#[derive(Debug, Serialize)]
pub struct SmtpConfigTestResponse {
    pub success: bool,
    pub message: String,
}

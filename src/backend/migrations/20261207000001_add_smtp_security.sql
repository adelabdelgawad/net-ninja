-- Security mode per SMTP server, as in Andalusia Assist: none | starttls | tls | ews (Exchange Web Services over HTTPS).
ALTER TABLE smtp_configs ADD COLUMN security TEXT NOT NULL DEFAULT 'starttls';

UPDATE smtp_configs SET security = CASE
    WHEN vendor = 'exchange' THEN 'ews'
    WHEN use_tls = 0 THEN 'none'
    WHEN port = 465 THEN 'tls'
    ELSE 'starttls'
END;

-- Exchange is now a security mode, not a vendor; EWS always used HTTPS 443 before this change.
UPDATE smtp_configs SET vendor = 'custom', port = 443 WHERE vendor = 'exchange';

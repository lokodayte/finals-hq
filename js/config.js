/* Public connection data for cloud sync. Both values are meant to be public: they only say which project to talk to.
   What protects the data is the sign-in plus Row Level Security (supabase/setup.sql).
   NEVER put a secret key here (sb_secret_… or service_role), and no password. Empty = cloud sync is off. */
FHQ_CLOUD = {url: "https://ebmehzjlhtuqeeymobou.supabase.co", key: "sb_publishable_aQ1Yu8CTPk_fUdRk42G4vA_EKyRD_eF"};

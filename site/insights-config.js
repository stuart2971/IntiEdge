/* IntiEdge Insights - backend configuration.

   Fill these two values in once the dedicated Supabase project exists:
   Supabase dashboard -> Project Settings -> API
     - Project URL       -> IE_SUPABASE_URL
     - Project API key (anon / publishable) -> IE_SUPABASE_ANON_KEY

   Both are safe to expose in the browser; security is enforced by Row Level
   Security (see supabase/schema.sql). While they are blank, the public Insights
   page shows a "coming soon" state and the admin page reports that the backend
   is not yet configured. */

window.IE_SUPABASE_URL = 'https://vzrvocsoibvbcffujkmj.supabase.co';
window.IE_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ6cnZvY3NvaWJ2YmNmZnVqa21qIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI4MjczMTksImV4cCI6MjA5ODQwMzMxOX0.dn7Db_1gI_0sfY3zhMltd8JsW8fv7XaGB4mpVWO_3ps';

/* The single account allowed to publish. Must match the RLS policy in
   supabase/schema.sql and the user created in Supabase Authentication. */
window.IE_ADMIN_EMAIL = 'shelly@intiedge.com';

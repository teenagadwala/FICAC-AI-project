from supabase_config import supabase

response = supabase.table("users").select("*").execute()

print(response.data)
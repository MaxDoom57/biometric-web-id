import sqlite3
import json

# Connect to the database
conn = sqlite3.connect('users.db')
cursor = conn.cursor()

output = []

# Get all tables
cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
tables = cursor.fetchall()
output.append("=" * 80)
output.append("DATABASE TABLES")
output.append("=" * 80)
for table in tables:
    output.append(f"- {table[0]}")

output.append("\n" + "=" * 80)
output.append("USERS TABLE")
output.append("=" * 80)

# Get column names
cursor.execute("PRAGMA table_info(users)")
columns = cursor.fetchall()
col_names = [col[1] for col in columns]
output.append(f"\nColumns: {', '.join(col_names)}\n")

# Get all users
cursor.execute("SELECT * FROM users")
users = cursor.fetchall()

if users:
    output.append(f"Total Users: {len(users)}\n")
    for i, user in enumerate(users, 1):
        output.append(f"User #{i}:")
        output.append("-" * 40)
        for col_name, value in zip(col_names, user):
            if col_name == 'biometric_hash':
                # Show only first 30 chars of hash
                output.append(f"  {col_name}: {value[:30]}..." if value else f"  {col_name}: None")
            elif col_name == 'descriptor':
                # Show descriptor info
                if value:
                    try:
                        desc = json.loads(value)
                        output.append(f"  {col_name}: [Float32Array with {len(desc)} values]")
                        output.append(f"    First 10 values: {desc[:10]}")
                    except:
                        output.append(f"  {col_name}: {value[:50]}...")
                else:
                    output.append(f"  {col_name}: None")
            else:
                output.append(f"  {col_name}: {value}")
        output.append("")
else:
    output.append("No users found in database.")

conn.close()
output.append("=" * 80)

# Print to console
result = "\n".join(output)
print(result)

# Also save to file
with open('database_view.txt', 'w', encoding='utf-8') as f:
    f.write(result)
    
print(f"\n✅ Database contents also saved to: database_view.txt")

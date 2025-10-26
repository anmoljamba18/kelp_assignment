CSV to JSON to PostgreSQL Processor

1️⃣ REQUIREMENTS
-----------------
- Node.js 18+
- PostgreSQL installed & running

2️⃣ DATABASE SETUP
------------------
Run these commands in SQL Shell (psql):
  CREATE DATABASE csvdb;
  CREATE USER csvuser WITH PASSWORD '1234';
  GRANT ALL PRIVILEGES ON DATABASE csvdb TO csvuser;

Then connect to csvdb and create table:
  \c csvdb
  CREATE TABLE public.users (
    id serial PRIMARY KEY,
    name varchar NOT NULL,
    age int4 NOT NULL,
    address jsonb NULL,
    additional_info jsonb NULL
  );

3️⃣ SETUP
----------
1. Copy this folder anywhere (e.g. Desktop)
2. Run in terminal:
     npm install
3. Create a .env file by copying .env.example and editing:
     DATABASE_URL=postgresql://csvuser:1234@localhost:5432/csvdb
     CSV_INPUT_DIR=C:\\Users\\YourUsername\\Desktop\\csvs
4. Place your CSV files in that folder

4️⃣ RUN
-------
  node processCsv.js

The script will:
- Parse CSV (without libraries)
- Convert to JSON
- Insert into Postgres
- Print Age-Group % Distribution

5️⃣ CHECK
----------
Run in psql:
  SELECT * FROM public.users;

CREATE TABLE IF NOT EXISTS users(id SERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, pass_hash TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS locks(code TEXT PRIMARY KEY, name TEXT NOT NULL, place TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS doors(id SERIAL PRIMARY KEY, user_id INT REFERENCES users(id) ON DELETE CASCADE, code TEXT REFERENCES locks(code), name TEXT, place TEXT,
  locked BOOLEAN DEFAULT true, open BOOLEAN DEFAULT false, unlock_until TIMESTAMPTZ, bat INT DEFAULT 80, emerg BOOLEAN DEFAULT false,
  bat_at TIMESTAMPTZ DEFAULT now(), low_sent BOOLEAN DEFAULT false, UNIQUE(user_id, code));
CREATE TABLE IF NOT EXISTS events(id SERIAL PRIMARY KEY, user_id INT REFERENCES users(id) ON DELETE CASCADE, door_id INT, who TEXT, type TEXT, text TEXT, alert BOOLEAN DEFAULT false, created_at TIMESTAMPTZ DEFAULT now());
INSERT INTO locks VALUES('PRI-1001','Porta Principal','Entrada'),('GAR-2305','Porta Garagem','Garagem'),('ESC-4821','Porta Escritório','2º Andar') ON CONFLICT DO NOTHING;

const mysql = require('mysql2/promise');
const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');

let pool;

async function getSecret() {
  const secretName = process.env.SECRET_NAME;
  if (!secretName) {
    throw new Error('SECRET_NAME environment variable is not set');
  }

  const client = new SecretsManagerClient({ region: process.env.AWS_REGION || 'ap-south-1' });
  const response = await client.send(
    new GetSecretValueCommand({ SecretId: secretName, VersionStage: 'AWSCURRENT' })
  );

  if (!response.SecretString) {
    throw new Error('Secret has no SecretString payload');
  }

  return JSON.parse(response.SecretString);
}

async function getPool() {
  if (pool) return pool;

  const secret = await getSecret();

  pool = mysql.createPool({
    host: secret.host,
    port: secret.port || 3306,
    user: secret.username,
    password: secret.password,
    database: secret.dbname || process.env.DB_NAME || 'appdb',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });

  
  await pool.query(`
    CREATE TABLE IF NOT EXISTS todos (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      completed BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  return pool;
}

module.exports = { getPool };

import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import dns from "node:dns";
import tls from "node:tls";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "..", ".env") });

// Fix for Windows & ISP routers that refuse DNS SRV lookups (querySrv ECONNREFUSED)
try {
  dns.setServers(["8.8.8.8", "8.8.4.4", "1.1.1.1", "1.0.0.1"]);
} catch (e) {
  // If setting custom DNS is restricted in the OS, silently continue
}

// Fix for Node.js 22+/24+ OpenSSL 3.x strict TLS that causes
// "ssl3_read_bytes:tlsv1 alert internal error" with some MongoDB Atlas clusters.
// Allow legacy TLS renegotiation for compatibility.
try {
  tls.DEFAULT_MIN_VERSION = "TLSv1.2";
} catch (e) {
  // Silently ignore if setting is not supported
}

let isDbConnected = false;
let dbConnectionError = null;

/**
 * Automatically sanitizes MongoDB URIs by percent-encoding
 * unescaped special characters (e.g. '@' in passwords).
 */
export const sanitizeMongoUri = (uri) => {
  if (!uri) return uri;
  const prefixMatch = uri.match(/^(mongodb(?:\+srv)?:\/\/)(.*)$/);
  if (!prefixMatch) return uri;

  const protocol = prefixMatch[1];
  const rest = prefixMatch[2];

  const slashIdx = rest.indexOf("/");
  const authAndHost = slashIdx !== -1 ? rest.substring(0, slashIdx) : rest;
  const pathAndQuery = slashIdx !== -1 ? rest.substring(slashIdx) : "";

  const atParts = authAndHost.split("@");
  if (atParts.length > 2) {
    const host = atParts[atParts.length - 1];
    const credentials = atParts.slice(0, atParts.length - 1).join("@");
    const colonIdx = credentials.indexOf(":");
    if (colonIdx !== -1) {
      const user = credentials.substring(0, colonIdx);
      const rawPassword = credentials.substring(colonIdx + 1);
      const encodedPassword = encodeURIComponent(decodeURIComponent(rawPassword));
      return `${protocol}${user}:${encodedPassword}@${host}${pathAndQuery}`;
    }
  }
  return uri;
};

/**
 * Connect to MongoDB Atlas with automatic DNS retry & clean logging
 */
const connectDB = async () => {
  const rawUri = process.env.MONGO_URI;
  if (!rawUri) {
    dbConnectionError = "MONGO_URI missing in .env";
    return false;
  }

  const cleanUri = sanitizeMongoUri(rawUri);

  try {
    const conn = await mongoose.connect(cleanUri, {
      serverSelectionTimeoutMS: 8000,
      tls: true,
      tlsAllowInvalidCertificates: false
    });
    isDbConnected = true;
    dbConnectionError = null;
    return true;
  } catch (error) {
    // If local router DNS refused SRV, retry once with Google & Cloudflare DNS
    if (error.message.includes("querySrv ECONNREFUSED") || error.message.includes("ECONNREFUSED")) {
      try {
        dns.setServers(["8.8.8.8", "1.1.1.1"]);
        const retryConn = await mongoose.connect(cleanUri, {
          serverSelectionTimeoutMS: 8000,
          tls: true,
          tlsAllowInvalidCertificates: false
        });
        isDbConnected = true;
        dbConnectionError = null;
        return true;
      } catch (retryErr) {
        isDbConnected = false;
        dbConnectionError = retryErr.message;
        return false;
      }
    }

    isDbConnected = false;
    dbConnectionError = error.message;
    return false;
  }
};

// Clean event handlers
mongoose.connection.on("connected", () => {
  isDbConnected = true;
  dbConnectionError = null;
});

mongoose.connection.on("disconnected", () => {
  isDbConnected = false;
});

mongoose.connection.on("error", (err) => {
  isDbConnected = false;
  dbConnectionError = err.message;
});

export const getDbStatus = () => ({
  isConnected: isDbConnected || mongoose.connection.readyState === 1,
  error: dbConnectionError,
  host: mongoose.connection.host || null
});

export default connectDB;

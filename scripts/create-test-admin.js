/* eslint-disable no-console */
const fs = require("fs");
const path = require("path");
const dns = require("dns");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const idx = line.indexOf("=");
    if (idx <= 0) continue;
    const key = line.slice(0, idx).trim();
    let value = line.slice(idx + 1).trim();

    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }

    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function getArg(name, fallback) {
  const prefix = `--${name}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  if (!hit) return fallback;
  return hit.slice(prefix.length);
}

function configureSeedDns() {
  const rawServers = process.env.SEED_DNS_SERVERS || "8.8.8.8,1.1.1.1";
  const servers = rawServers
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  if (servers.length === 0) return;

  try {
    dns.setServers(servers);
    console.log(`DNS para seed configurado: ${servers.join(", ")}`);
  } catch (error) {
    console.warn("No se pudo configurar DNS personalizado para seed:", error.message);
  }
}

async function main() {
  const cwd = process.cwd();
  loadEnvFile(path.join(cwd, ".env.local"));
  loadEnvFile(path.join(cwd, ".env"));
  configureSeedDns();

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error("MONGODB_URI no esta definido en .env/.env.local");
  }

  const defaults = {
    name: "Admin de Prueba",
    email: "admin.ari@sge.production",
    password: "Admin.1234!",
    role: "AdminTenant",
    tenantId: "69d2df61c115fd057e026eb6",
  };

  const name = getArg("name", defaults.name);
  const email = getArg("email", defaults.email);
  const password = getArg("password", defaults.password);
  const role = getArg("role", defaults.role);
  const tenantId = getArg("tenantId", defaults.tenantId);

  if (!email || !password || !name) {
    throw new Error("Debes indicar --name, --email y --password");
  }

  if (!['SuperAdmin', 'AdminTenant', 'Nurse', 'Client', 'Guest'].includes(role)) {
    throw new Error("Rol invalido. Usa SuperAdmin, AdminTenant, Nurse, Client o Guest");
  }

  if (role !== "SuperAdmin" && !mongoose.Types.ObjectId.isValid(tenantId)) {
    throw new Error("tenantId invalido (ObjectId)");
  }

  await mongoose.connect(mongoUri, { bufferCommands: false });

  const UserSchema = new mongoose.Schema(
    {
      tenantId: { type: mongoose.Schema.Types.ObjectId, ref: "Tenant", required: false },
      name: { type: String, required: true },
      email: { type: String, required: true, index: true },
      passwordHash: { type: String },
      role: {
        type: String,
        enum: ["SuperAdmin", "AdminTenant", "Nurse", "Client", "Guest"],
        default: "Client",
      },
    },
    { timestamps: true }
  );

  const TenantSchema = new mongoose.Schema(
    {
      name: String,
      domain: String,
    },
    { timestamps: true }
  );

  const User = mongoose.models.User || mongoose.model("User", UserSchema);
  const Tenant = mongoose.models.Tenant || mongoose.model("Tenant", TenantSchema);

  let tenantObjectId;
  if (role !== "SuperAdmin") {
    tenantObjectId = new mongoose.Types.ObjectId(tenantId);
    const tenantExists = await Tenant.exists({ _id: tenantObjectId });
    if (!tenantExists) {
      throw new Error(`No existe tenant con id ${tenantId}`);
    }
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const query = role === "SuperAdmin"
    ? { email, role: "SuperAdmin" }
    : { email, tenantId: tenantObjectId };

  const set = {
    name,
    email,
    passwordHash,
    role,
  };

  const update = role === "SuperAdmin"
    ? { $set: set, $unset: { tenantId: "" } }
    : { $set: { ...set, tenantId: tenantObjectId } };

  const doc = await User.findOneAndUpdate(query, update, {
    returnDocument: "after",
    upsert: true,
    setDefaultsOnInsert: true,
  }).lean();

  console.log("Usuario administrador listo");
  console.log(JSON.stringify({
    id: String(doc._id),
    name: doc.name,
    email: doc.email,
    role: doc.role,
    tenantId: doc.tenantId ? String(doc.tenantId) : null,
  }, null, 2));

  console.log("\nCredenciales de prueba:");
  console.log(`email: ${email}`);
  console.log(`password: ${password}`);

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error("Error creando admin:", err.message || err);
  try {
    await mongoose.disconnect();
  } catch {}
  process.exit(1);
});

const fs = require("fs/promises");
const path = require("path");

exports.up = async (knex) => {
  const schemaPath = path.resolve(__dirname, "..", "modules", "support", "support.schema.sql");
  const sql = (await fs.readFile(schemaPath, "utf8")).trim();
  if (sql) {
    await knex.raw(sql);
  }
};

exports.down = async (knex) => {
  await knex.raw("DROP TABLE IF EXISTS support_triage_tickets");
};

exports.config = {
  transaction: false
};

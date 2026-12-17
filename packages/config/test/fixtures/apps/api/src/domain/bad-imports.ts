import 'fastify';
import '@fastify/cors';
import 'drizzle-orm/pg-core';
import 'pg';
import '../adapters/out/stock-table';
import '../application/list-stocks';
import 'google-auth-library';

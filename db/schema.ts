import {sqliteTable,text,integer} from 'drizzle-orm/sqlite-core'
export const records=sqliteTable('registro',{id:text('id').primaryKey(),version:integer('version').notNull(),data:text('data').notNull()})

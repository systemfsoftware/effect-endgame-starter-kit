import * as Context from 'effect/Context'

export class SiteDatabase extends Context.Service<SiteDatabase, D1Database>()(
  '@endgame/site/site-database.service/SiteDatabase',
) {}

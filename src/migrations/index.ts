import * as migration_20261205_124241_initial from './20261205_124241_initial';
import * as migration_20261205_130140_article_extras from './20261205_130140_article_extras';
import * as migration_20261206_171615_publive_parity from './20261206_171615_publive_parity';

export const migrations = [
  {
    up: migration_20261205_124241_initial.up,
    down: migration_20261205_124241_initial.down,
    name: '20261205_124241_initial',
  },
  {
    up: migration_20261205_130140_article_extras.up,
    down: migration_20261205_130140_article_extras.down,
    name: '20261205_130140_article_extras',
  },
  {
    up: migration_20261206_171615_publive_parity.up,
    down: migration_20261206_171615_publive_parity.down,
    name: '20261206_171615_publive_parity'
  },
];

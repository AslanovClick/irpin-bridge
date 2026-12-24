import * as migration_20261224_100608_initial from './20261224_100608_initial';

export const migrations = [
  {
    up: migration_20261224_100608_initial.up,
    down: migration_20261224_100608_initial.down,
    name: '20261224_100608_initial'
  },
];

import * as migration_20261231_201902_initial from './20261231_201902_initial';

export const migrations = [
  {
    up: migration_20261231_201902_initial.up,
    down: migration_20261231_201902_initial.down,
    name: '20261231_201902_initial'
  },
];

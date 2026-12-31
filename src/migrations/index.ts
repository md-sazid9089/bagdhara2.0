import * as migration_20261231_201902_initial from './20261231_201902_initial';
import * as migration_20261231_210814_media_storage_and_sizes from './20261231_210814_media_storage_and_sizes';

export const migrations = [
  {
    up: migration_20261231_201902_initial.up,
    down: migration_20261231_201902_initial.down,
    name: '20261231_201902_initial',
  },
  {
    up: migration_20261231_210814_media_storage_and_sizes.up,
    down: migration_20261231_210814_media_storage_and_sizes.down,
    name: '20261231_210814_media_storage_and_sizes'
  },
];

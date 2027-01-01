import * as migration_20261231_201902_initial from './20261231_201902_initial';
import * as migration_20261231_210814_media_storage_and_sizes from './20261231_210814_media_storage_and_sizes';
import * as migration_20270101_054943_phase_3 from './20270101_054943_phase_3';

export const migrations = [
  {
    up: migration_20261231_201902_initial.up,
    down: migration_20261231_201902_initial.down,
    name: '20261231_201902_initial',
  },
  {
    up: migration_20261231_210814_media_storage_and_sizes.up,
    down: migration_20261231_210814_media_storage_and_sizes.down,
    name: '20261231_210814_media_storage_and_sizes',
  },
  {
    up: migration_20270101_054943_phase_3.up,
    down: migration_20270101_054943_phase_3.down,
    name: '20270101_054943_phase_3'
  },
];

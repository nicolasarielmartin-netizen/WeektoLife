import { Event } from '../models/index.js';
import { crud } from '../crud.js';

export default crud(Event, {
  fields: ['name', 'kind', 'date', 'startTime', 'durationMin', 'notes', 'done'],
});

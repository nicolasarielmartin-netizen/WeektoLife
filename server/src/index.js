import 'dotenv/config';
import mongoose from 'mongoose';
import { app } from './app.js';

await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/weektolife');
app.listen(process.env.PORT || 4000, () => console.log('API lista en :4000'));

const dns = require("node:dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const dotenv = require('dotenv')
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config();

const app = express();
const port = process.env.PORT;

// Middleware
app.use(cors({
    origin: [
        'http://localhost:5173', // Keep old port just in case
        'http://localhost:3000', // FIX: Add your current local Next.js port!
        'https://web.app'
    ],
    credentials: true
}));
app.use(express.json());

const uri = process.env.MONGODB_URI;
 
const client = new MongoClient(uri, {
    serverApi: { version: ServerApiVersion.v1, strict: true, deprecationErrors: true }
});

// JWT Verification Middleware
const verifyToken = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        return res.status(401).send({ message: 'Unauthorized access' });
    }
    const token = authHeader.split(' ')[1];
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err) {
            return res.status(403).send({ message: 'Forbidden access' });
        }
        req.decoded = decoded;
        next();
    });
};

async function run() {
    try {
        const db = client.db('mediQueueDB');
        const tutorCollection = db.collection('tutors');
        const bookingCollection = db.collection('bookings');

        // Authentication - Generate Token
        app.post('/jwt', async (req, res) => {
            const user = req.body;
            const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '1h' });
            res.send({ token });
        });

        // ------------------ TUTORS ROUTES ------------------
        
        // GET Tutors with search, filter, and limit parameters
        app.get('/tutors', async (req, res) => {
            const { search, startDate, endDate, limit } = req.query;
            let query = {};

            // Name search ($regex case-insensitive)
            if (search) {
                query.name = { $regex: search, $options: 'i' };
            }

            // Date filtering ($gte, $lte)
            if (startDate || endDate) {
                query.sessionStartDate = {};
                if (startDate) query.sessionStartDate.$gte = startDate;
                if (endDate) query.sessionStartDate.$lte = endDate;
            }

            let cursor = tutorCollection.find(query);
            
            if (limit) {
                cursor = cursor.limit(parseInt(limit));
            }

            const result = await cursor.toArray();
            res.send(result);
        });

        // GET Single Tutor Detail
        app.get('/tutors/:id', async (req, res) => {
            const id = req.params.id;
            const result = await tutorCollection.findOne({ _id: new ObjectId(id) });
            res.send(result);
        });

        // POST Create New Tutor
        app.post('/tutors', verifyToken, async (req, res) => {
            const tutor = req.body;
            const result = await tutorCollection.insertOne(tutor);
            res.send(result);
        });

        // PUT Update Tutor
        app.put('/tutors/:id', verifyToken, async (req, res) => {
            const id = req.params.id;
            const filter = { _id: new ObjectId(id) };
            const updatedTutor = req.body;
            const updateDoc = {
                $set: {
                    name: updatedTutor.name,
                    photo: updatedTutor.photo,
                    subject: updatedTutor.subject,
                    availableDays: updatedTutor.availableDays,
                    timeSlot: updatedTutor.timeSlot,
                    hourlyFee: updatedTutor.hourlyFee,
                    totalSlot: updatedTutor.totalSlot,
                    sessionStartDate: updatedTutor.sessionStartDate,
                    institution: updatedTutor.institution,
                    experience: updatedTutor.experience,
                    location: updatedTutor.location,
                    teachingMode: updatedTutor.teachingMode,
                },
            };
            const result = await tutorCollection.updateOne(filter, updateDoc);
            res.send(result);
        });

        // DELETE Tutor
        app.delete('/tutors/:id', verifyToken, async (req, res) => {
            const id = req.params.id;
            const result = await tutorCollection.deleteOne({ _id: new ObjectId(id) });
            res.send(result);
        });


        // ------------------ BOOKINGS ROUTES ------------------

        // POST Create Booking with Transaction Logic (Auto Decrease Slot)
        app.post('/bookings', verifyToken, async (req, res) => {
            const booking = req.body;
            const tutorId = booking.tutorId;

            // Fetch the tutor data to perform strict real-time server validation
            const tutor = await tutorCollection.findOne({ _id: new ObjectId(tutorId) });
            
            if (!tutor) {
                return res.status(404).send({ message: 'Tutor profile not found' });
            }
            if (parseInt(tutor.totalSlot) <= 0) {
                return res.status(400).send({ message: 'No available slots left.' });
            }

            const currentDate = new Date().toISOString().split('T')[0];
            if (currentDate < tutor.sessionStartDate.split('T')[0]) {
                return res.status(400).send({ message: 'Booking is not available yet for this tutor' });
            }

            // Step 1: Save the Booking Entry
            const bookingResult = await bookingCollection.insertOne(booking);

            // Step 2: Atomic Decrement of Tutor totalSlot
            await tutorCollection.updateOne(
                { _id: new ObjectId(tutorId) },
                { $inc: { totalSlot: -1 } }
            );

            res.send(bookingResult);
        });

        // GET Bookings specific to logged-in student
        app.get('/my-bookings', verifyToken, async (req, res) => {
            const email = req.query.email;
            if (req.decoded.email !== email) {
                return res.status(403).send({ message: 'Forbidden access' });
            }
            const query = { studentEmail: email };
            const result = await bookingCollection.find(query).toArray();
            res.send(result);
        });

        // PATCH Update booking status to Cancelled
        app.patch('/bookings/:id', verifyToken, async (req, res) => {
            const id = req.params.id;
            const filter = { _id: new ObjectId(id) };
            const updateDoc = {
                $set: { status: 'cancelled' }
            };
            const result = await bookingCollection.updateOne(filter, updateDoc);
            res.send(result);
        });

    } finally {
        // Keep running
    }
}
run().catch(console.dir);

app.get('/', (req, res) => res.send('MediQueue Server Operational'));
app.listen(port, () => console.log(`Server running on port ${port}`));

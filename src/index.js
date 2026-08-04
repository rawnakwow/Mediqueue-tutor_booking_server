require("dotenv").config();


const express=require("express");

const cors=require("cors");


const {
connectDB
}=require("./config/mongodb");



const authRoutes=require("./routes/authRoutes");

const tutorRoutes=require("./routes/tutorRoutes");

const bookingRoutes=require("./routes/bookingRoutes");



const app=express();



app.use(cors({

origin:[
process.env.CLIENT_URL
],

credentials:true

}));


app.use(express.json());



app.use("/auth",authRoutes);

app.use("/tutors",tutorRoutes);

app.use("/bookings",bookingRoutes);



app.get("/",(req,res)=>{

res.send(
"MediQueue Server Running"
);

});



connectDB()
.then(()=>{


app.listen(
process.env.PORT,
()=>{

console.log(
`Server running on ${process.env.PORT}`
);

});


});
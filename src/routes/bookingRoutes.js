const router=require("express").Router();

const {ObjectId}=require("mongodb");

const {getDB}=require("../config/mongodb");

const verifyToken=require("../middleware/verifyToken");



// CREATE BOOKING

router.post("/",verifyToken,async(req,res)=>{


const db=getDB();


const tutors=db.collection("tutors");

const bookings=db.collection("bookings");



const booking=req.body;


const tutor =
await tutors.findOne({

_id:new ObjectId(booking.tutorId)

});



if(!tutor){

return res.status(404).send({

message:"Tutor not found"

});

}



if(tutor.totalSlot<=0){

return res.status(400).send({

message:"No available slots left"

});

}



await bookings.insertOne(booking);



await tutors.updateOne(

{
_id:new ObjectId(booking.tutorId)
},

{
$inc:{
totalSlot:-1
}
}

);



res.send({

success:true

});


});




// MY BOOKINGS


router.get("/",verifyToken,async(req,res)=>{


const db=getDB();


const bookings=db.collection("bookings");



const result =
await bookings.find({

studentEmail:req.user.email

}).toArray();



res.send(result);


});




// CANCEL


router.patch("/:id",verifyToken,async(req,res)=>{


const db=getDB();

const bookings=db.collection("bookings");



const result =
await bookings.updateOne(

{
_id:new ObjectId(req.params.id)
},

{
$set:{
status:"cancelled"
}
}

);



res.send(result);


});


module.exports=router;
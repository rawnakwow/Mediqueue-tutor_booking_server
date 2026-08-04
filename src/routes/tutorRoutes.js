const router=require("express").Router();

const {ObjectId}=require("mongodb");

const {getDB}=require("../config/mongodb");

const verifyToken=require("../middleware/verifyToken");



// GET ALL TUTORS

router.get("/",async(req,res)=>{


const db=getDB();

const tutors=db.collection("tutors");


const result =
await tutors.find({}).toArray();


res.send(result);


});




// CREATE TUTOR


router.post("/",verifyToken,async(req,res)=>{


const db=getDB();

const tutors=db.collection("tutors");


const tutor=req.body;


const result =
await tutors.insertOne(tutor);


res.send(result);


});




// SINGLE TUTOR


router.get("/:id",async(req,res)=>{


const db=getDB();

const tutors=db.collection("tutors");


const result =
await tutors.findOne({

_id:new ObjectId(req.params.id)

});


res.send(result);


});




// UPDATE


router.put("/:id",verifyToken,async(req,res)=>{


const db=getDB();

const tutors=db.collection("tutors");



const result =
await tutors.updateOne(

{
_id:new ObjectId(req.params.id)
},

{
$set:req.body
}

);


res.send(result);


});




// DELETE


router.delete("/:id",verifyToken,async(req,res)=>{


const db=getDB();

const tutors=db.collection("tutors");


const result =
await tutors.deleteOne({

_id:new ObjectId(req.params.id)

});


res.send(result);


});



module.exports=router;
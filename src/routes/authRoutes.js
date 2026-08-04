const router=require("express").Router();

const bcrypt=require("bcryptjs");

const jwt=require("jsonwebtoken");

const {getDB}=require("../config/mongodb");


router.post("/register",async(req,res)=>{


const db=getDB();

const users=db.collection("users");


const {
name,
email,
photoURL,
password
}=req.body;



const exist=
await users.findOne({email});


if(exist){

return res.status(400).send({
message:"User already exists"
});

}



const hash=
await bcrypt.hash(password,10);



const user={

name,
email,
photoURL,
password:hash

};



await users.insertOne(user);



res.send({

success:true,
message:"Registration successful"

});


});





router.post("/login",async(req,res)=>{


const db=getDB();

const users=db.collection("users");


const {
email,
password
}=req.body;



const user=
await users.findOne({email});



if(!user){

return res.status(404).send({
message:"User not found"
});

}



const match=
await bcrypt.compare(
password,
user.password
);



if(!match){

return res.status(401).send({
message:"Wrong password"
});

}




const token=
jwt.sign(

{
email:user.email
},

process.env.JWT_SECRET,

{
expiresIn:"1h"
}

);



res.send({

token,

user:{
name:user.name,
email:user.email,
photoURL:user.photoURL
}

});



});


module.exports=router;
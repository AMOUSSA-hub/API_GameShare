const mongoose = require('mongoose');

// Schéma du jeu
const gameSchema = new mongoose.Schema({

   
    title: {
        type: String,
        required: true,
        trim: true,
        minlength: 1,
        maxlength: 100,
        unique: true
    },

     platform:  {
        type: [String],
        required: true,
        trim: true,
        enum: ['PC', 'PlayStation', 'Xbox', 'Nintendo Switch', 'Mobile', 'Other']
     },
     
     genre: {
        type: String,
        required: true,
        trim: true,
        maxlength: 50
     },

     releaseYear: {
        type: Number,
        required: true
     }, 
     
     
 status : {
        type: String,
        required: true,
        enum: ['available', 'borrowed', 'playing'],
        default: 'available'
     },
 
 
 
 ownerId:{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
 },

  borrowedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User' 
  }, 
  borrowedAt : {
    type: Date  
  }

}, { timestamps: true });




const Game = mongoose.model('Game', gameSchema);
module.exports = Game;
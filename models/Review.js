const mongoose = require('mongoose');


// Schéma de l'avis
const reviewSchema = new mongoose.Schema({

    gameId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Game',
        required: true
    },
    
    userId: {      
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    },

    comment: {
        type: String,
        trim: true,
        maxlength: 500
    },
    createdAt: {
        type: Date,
        default: Date.now
    }

}, { timestamps: true });

reviewSchema.index({ userId: 1, gameId: 1 }, { unique: true });

const Review = mongoose.model('Review', reviewSchema);
module.exports = Review;
import {Router} from "express";
import { registerUser ,loginUser,logoutUser,refreshAccessToken,changeCurrentPassword,getCurrentUser,updateAccountDetails, updateUserAvatar, updateUserCoverImage, getUserChannelProfile, getWatchHistory} from "../controllers/user.controller.js";
import {verifyJWT} from "../middlewares/auth.middleware.js"
const router=Router();
import {upload} from "../middlewares/multer.middleware.js"

router.route("/register").post(
    upload.fields([
      {
        name:"avatar",
        maxCount:1
      },
      { 
       name: "coverImage",
       maxcount:1
      }
    ]),
    registerUser
);


// router.route("/login").post()

router.route("/login").post(loginUser)

// secured routes 
router.route("/logout").post(verifyJWT,logoutUser)
router.route("/refresh-token").post(refreshAccessToken) // isme humnae koi middleware filhal ke liye nhi lagay hae
router.route("/change-password").post(verifyJWT,changeCurrentPassword)
router.route("/current-user").get(verifyJWT,getCurrentUser)
router.route("/update-account").patch(verifyJWT,updateAccountDetails)    //patch kyu rakha isse?                     // jabh request.body se aaye toh chinta no but if url then chinta
router.route("/avatar").patch(verifyJWT,upload.single("avatar"),updateUserAvatar)
router.route("/cover-image").patch(verifyJWT,upload.single("coverImage"),updateUserCoverImage) // multer bhi beehc mae use kiya hae
// app jabh params se lete ho tabh problem hoti hae yha aap  ne usse username already bol diya hae
router.route("/c/:username").get(verifyJWT,getUserChannelProfile)  // username is a routeparameter thatis being used
router.route("/history").get(verifyJWT,getWatchHistory)
export default router;




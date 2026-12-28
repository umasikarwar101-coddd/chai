import {verifyJWT} from "../middlewares/auth.middleware.js"
import {upload} from "../middlewares/multer.middleware.js"
import {Router} from "express";
import{
    healthcheck
} from "../controllers/healthcheck.controller.js"

const router=Router();
router.use(verifyJWT);

router.route('/').get(healthcheck);

export default router

import { Amplify } from "aws-amplify";

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID || "ap-south-1_Rn20h4cb0",
      userPoolClientId: import.meta.env.VITE_COGNITO_USER_POOL_CLIENT_ID || "6inpo2ll2vuo8rqshbnvb2944d",
    },
  },
});

export default Amplify;


import { Amplify } from "aws-amplify";

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: "ap-south-1_Rn20h4cb0",
      userPoolClientId: "6inpo2ll2vuo8rqshbnvb2944d",
    },
  },
});

export default Amplify;

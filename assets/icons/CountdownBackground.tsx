import * as React from "react";
import Svg, { Rect } from "react-native-svg";
const CountdownBackground = (props: any) => (
  <Svg
    width={107}
    height={43}
    viewBox="0 0 107 43"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <Rect width={51} height={43} rx={9} fill="#030915" />
    <Rect x={55} width={52} height={43} rx={9} fill="#030915" />
    <Rect x={31} y={6} width={43} height={33} rx={9} fill="#030915" />
  </Svg>
);
export default CountdownBackground;

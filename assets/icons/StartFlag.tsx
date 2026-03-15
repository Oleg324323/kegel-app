import * as React from "react";
import Svg, { Rect, Defs, Pattern, Use, Image } from "react-native-svg";
const StartFlag = (props: any) => (
  <Svg
    width={99}
    height={100}
    viewBox="0 0 99 100"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    xmlnsXlink="http://www.w3.org/1999/xlink"
    {...props}
  >
    <Rect
      x={0}
      y={0}
      width={80.8421}
      height={80.8421}
      transform="rotate(0)"
      fill="url(#pattern0_20_909)"
    />
    <Defs>
      <Pattern
        id="pattern0_20_909"
        patternContentUnits="objectBoundingBox"
        width={1}
        height={1}
      >
        <Use xlinkHref="#image0_20_909" transform="scale(0.0104167)" />
      </Pattern>
      <Image
        id="image0_20_909"
        width={96}
        height={96}
        preserveAspectRatio="none"
        xlinkHref="data:image/png;base64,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"
      />
    </Defs>
  </Svg>
);
export default StartFlag;

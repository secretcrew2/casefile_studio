import React from "react";
import { Composition } from "remotion";
import propsData from "../data/props.json";
import { CaseProps, MauraMurray } from "./MauraMurray";

const caseProps = propsData as CaseProps;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MauraMurray"
        component={MauraMurray}
        width={1080}
        height={1920}
        fps={caseProps.fps || 30}
        durationInFrames={caseProps.durationFrames || 1730}
      />
    </>
  );
};

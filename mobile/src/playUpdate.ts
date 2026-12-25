import { requireOptionalNativeModule } from "expo";

/** Native module in modules/play-update. It's missing in Expo Go. */
const native = requireOptionalNativeModule<{ installedFromPlay(): boolean; startUpdate(): Promise<boolean> }>("PlayUpdate");

/** Play forbids apps it installed from updating any other way, so those copies never see the GitHub APK. */
export const fromPlay = native?.installedFromPlay() ?? false;

/** Opens Google Play's update screen if a newer version is there. */
export const startPlayUpdate = async () => (await native?.startUpdate()) ?? false;

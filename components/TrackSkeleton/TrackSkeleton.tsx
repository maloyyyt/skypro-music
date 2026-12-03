
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import styles from "./TrackSkeleton.module.css";

const SKELETON_COUNT = 6;

export default function TrackSkeleton() {
  return (
    <div
      className={styles["skeleton"]}
      aria-label="Загрузка треков"
      role="status"
    >
      <div className={styles["header"]}>
        <span>Трек</span>
        <span>Исполнитель</span>
        <span>Альбом</span>
        <span className={styles["duration"]}>Время</span>
      </div>

      <div className={styles["list"]}>
        {Array.from({ length: SKELETON_COUNT }, (_, index) => (
          <div className={styles["track"]} key={index}>
            <div className={styles["trackInfo"]}>
              <Skeleton
                circle
                width={40}
                height={40}
                className={styles["cover"]}
              />
              <div className={styles["trackText"]}>
                <Skeleton width="75%" height={14} />
                <Skeleton width="45%" height={12} />
              </div>
            </div>

            <div className={styles["author"]}>
              <Skeleton width="65%" height={14} />
            </div>

            <div className={styles["album"]}>
              <Skeleton width="60%" height={14} />
            </div>

            <div className={styles["time"]}>
              <Skeleton width={30} height={14} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

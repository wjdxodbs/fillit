package com.wjdxodbs.fillit

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.os.Build
import com.reactnativeandroidwidget.RNWidgetJsCommunication
import com.reactnativeandroidwidget.RNWidgetUtil
import java.util.Calendar

/**
 * 폰의 시간대로 00:00에 위젯을 갱신하고, 다음 자정 알람을 다시 스케줄합니다.
 */
class MidnightWidgetUpdateReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        if (!hasWidgets(context)) return
        // 자정, 재부팅, 폰의 시간대나 시계를 바꿨을 때
        scheduleNextMidnight(context)
        if (isPhoneSideways(context)) {
            scheduleRetry(context)
            return
        }
        WIDGET_NAMES.forEach { RNWidgetJsCommunication.requestWidgetUpdate(context, it) }
    }

    companion object {
        /** app.config.js에 등록한 위젯 이름 */
        private val WIDGET_NAMES = listOf("FillitGrass", "FillitGrassLow")

        private const val MIDNIGHT_REQUEST_CODE = 34001
        private const val RETRY_REQUEST_CODE = 34002
        private const val WINDOW_REQUEST_CODE = 34003

        /** Android 12부터 정할 수 있는 가장 짧은 범위 */
        private const val WINDOW_MILLIS = 10 * 60 * 1000L
        private const val RETRY_MILLIS = 15 * 60 * 1000L
        private const val TABLET_WIDTH_DP = 600

        /**
         * 폰의 시간대로 다음 00:00:00에 알람을 스케줄합니다.
         * 앱 시작 시, 위젯을 처음 놓을 때, 알람 수신 시 호출합니다.
         * 앱을 오래 열지 않으면 Android가 알람을 하루 한 번만 보내므로, 위젯이 없으면 목표 알림에 양보합니다.
         */
        @JvmStatic
        fun scheduleNextMidnight(context: Context) {
            if (!hasWidgets(context)) return
            val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
            val nextMidnight = Calendar.getInstance().apply {
                set(Calendar.HOUR_OF_DAY, 0)
                set(Calendar.MINUTE, 0)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
                add(Calendar.DAY_OF_MONTH, 1)
            }.timeInMillis
            val midnight = alarmIntent(context, MIDNIGHT_REQUEST_CODE)

            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarmManager.canScheduleExactAlarms()) {
                alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextMidnight, midnight)
                return
            }
            // 정확한 알람이 허용되지 않으면 1시간까지 늦는다. 폰이 쉬는 중에도 오도록 이것은 그대로 두고,
            // 쓰는 중에는 10분 안에 오는 알람을 함께 건다. 먼저 온 쪽이 둘 다 다음 자정으로 옮긴다
            alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextMidnight, midnight)
            alarmManager.setWindow(
                AlarmManager.RTC_WAKEUP,
                nextMidnight,
                WINDOW_MILLIS,
                alarmIntent(context, WINDOW_REQUEST_CODE),
            )
        }

        private fun hasWidgets(context: Context): Boolean =
            WIDGET_NAMES.any { RNWidgetUtil.getWidgetIds(context, it).isNotEmpty() }

        /**
         * 위젯 라이브러리는 지금 화면 방향의 크기로 그린다. 폰을 눕힌 채 그리면 세운 뒤에 오른쪽이 잘린다.
         * 태블릿의 홈 화면은 누워 있을 수 있어 그대로 그린다
         */
        private fun isPhoneSideways(context: Context): Boolean {
            val configuration = context.resources.configuration
            return configuration.orientation == Configuration.ORIENTATION_LANDSCAPE &&
                configuration.smallestScreenWidthDp < TABLET_WIDTH_DP
        }

        /** 누워 있는 동안은 영상을 보는 중일 때가 많다. 폰을 깨우지 않고 잠시 뒤에 다시 본다 */
        private fun scheduleRetry(context: Context) {
            val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
            alarmManager.set(
                AlarmManager.RTC,
                System.currentTimeMillis() + RETRY_MILLIS,
                alarmIntent(context, RETRY_REQUEST_CODE),
            )
        }

        private fun alarmIntent(context: Context, requestCode: Int): PendingIntent =
            PendingIntent.getBroadcast(
                context,
                requestCode,
                Intent(context, MidnightWidgetUpdateReceiver::class.java),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
            )
    }
}
